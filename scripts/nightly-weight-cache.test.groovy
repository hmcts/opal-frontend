import groovy.json.JsonException
import groovy.json.JsonOutput
import groovy.json.JsonSlurperClassic

// Run from the repository root with groovy scripts/nightly-weight-cache.test.groovy.
def jenkinsTypes = new GroovyClassLoader()
jenkinsTypes.parseClass('package hudson; class AbortException extends IOException {}')
def invalidJson = jenkinsTypes.parseClass('package net.sf.json; class JSONException extends RuntimeException {}')
def yarnBuilder = jenkinsTypes.parseClass('''
  package uk.gov.hmcts.contino
  class YarnBuilder {
    Closure runCommand
    void yarn(String command) { runCommand.call(command) }
  }
''')
// Compile the actual pipeline with just the Jenkins-provided annotation and types substituted.
def script = new GroovyShell(jenkinsTypes).parse(
  new File('Jenkinsfile_nightly').text.replaceFirst(/(?m)^@Library\([^\n]+\)\n/, ''),
  'Jenkinsfile_nightly.groovy'
)

String weightsDir = 'cypress/parallel/weights'
String smokeFile = "${weightsDir}/smoke-parallel-weights.json"
String functionalFile = "${weightsDir}/functional-parallel-weights.json"
String smokeArtifact = "${weightsDir}/pipeline/smoke-parallel-weights.json"
String functionalArtifact = "${weightsDir}/pipeline/functional-parallel-weights.json"
String masterJob = 'HMCTS_Nightly/opal-frontend/master'
def weights = { int duration -> ['cypress/example.feature': [time: duration, weight: 10]] }
Map files = [:]
Map recordedBuilds = [:]
Map archived = [:]
List copies = []
String directory = ''
long timestamp = 0
def putFile = { String path, String text -> files[path] = [text: text, lastModified: ++timestamp] }
def getWeights = { String path -> new JsonSlurperClassic().parseText(files[path].text) }
def build = { int number, String result, Map previous ->
  [number: number, result: result, previousCompletedBuild: previous]
}

script.binding = new Binding([
  env: [JOB_NAME: masterJob],
  params: [Smoke: true, Functional: true],
  currentBuild: [previousCompletedBuild: null, result: 'FAILURE'],
  dir: { String path, Closure body ->
    directory = path
    try {
      body.call()
    } finally {
      directory = ''
    }
  },
  deleteDir: { files.keySet().removeAll { it.startsWith("${directory}/") } },
  fileExists: { path -> files.containsKey(path.toString()) },
  findFiles: { Map args -> (files[args.glob.toString()] ? [files[args.glob.toString()]] : []) as Object[] },
  readJSON: { Map args ->
    try {
      return getWeights(args.file.toString())
    } catch (JsonException e) {
      throw invalidJson.getDeclaredConstructor().newInstance()
    }
  },
  writeJSON: { Map args -> putFile(args.file.toString(), JsonOutput.toJson(args.json)) },
  specific: { String number -> number },
  lastSuccessful: { -> 'lastSuccessful' },
  copyArtifacts: { Map args ->
    assert args.optional && args.flatten
    copies.add(args)
    script.binding.env.COPYARTIFACT_BUILD_NUMBER_NIGHTLY_WEIGHTS = args.selector
    args.filter.split(',').each { String path ->
      String content = recordedBuilds[args.selector]?.get(path)
      if (content != null) {
        putFile("${directory}/${path.tokenize('/').last()}", content)
      }
    }
  },
  archiveArtifacts: { Map args -> archived[args.artifacts.toString()] = getWeights(args.artifacts.toString()) },
  echo: { message -> },
  sh: { command -> },
  stage: { name, Closure body -> body.call() },
  catchError: { Map args, Closure body -> body.call() },
  withEnv: { List entries, Closure body -> body.call() },
])
// The newest build has no weights. Each suite recovers from a different failed build.
recordedBuilds['3'] = [(smokeArtifact): JsonOutput.toJson(weights(30)), (functionalArtifact): 'invalid JSON']
recordedBuilds['2'] = [(smokeArtifact): JsonOutput.toJson(weights(20)), (functionalArtifact): JsonOutput.toJson(weights(200))]
script.binding.currentBuild.previousCompletedBuild = build(4, 'SUCCESS', build(3, 'FAILURE', build(2, 'FAILURE', null)))
script.restoreNightlyWeights()
assert getWeights(smokeFile) == weights(30)
assert getWeights(functionalFile) == weights(200)
assert copies*.selector == ['4', '3', '2']
assert copies.last().filter == functionalArtifact
assert files.keySet().every { !it.startsWith("${weightsDir}/restore/") }

// A disabled suite is not restored. An unusable artifact leaves the checked-in weights available.
copies.clear()
script.binding.params.Smoke = false
script.binding.currentBuild.previousCompletedBuild = build(5, 'FAILURE', null)
putFile(functionalFile, JsonOutput.toJson(weights(100)))
recordedBuilds['5'] = [(functionalArtifact): JsonOutput.toJson(['cypress/example.feature': [time: 10, weight: 0]])]
script.restoreNightlyWeights()
assert copies*.filter == [functionalArtifact]
assert getWeights(functionalFile) == weights(100)

// A new branch can still use the master nightly cache.
copies.clear()
script.binding.env.JOB_NAME = 'HMCTS_Nightly/opal-frontend/PR-99'
script.binding.currentBuild.previousCompletedBuild = null
recordedBuilds.lastSuccessful = [(functionalArtifact): JsonOutput.toJson(weights(600))]
script.restoreNightlyWeights()
assert copies*.projectName == ["/${masterJob}"]
assert getWeights(functionalFile) == weights(600)

def builder = yarnBuilder.getDeclaredConstructor().newInstance()
// An identical file written by this run is fresh. Smoke publishes it even with an earlier stage failure.
builder.runCommand = { String command ->
  assert command == 'test:smoke'
  putFile(smokeFile, JsonOutput.toJson(weights(30)))
}
script.runSmokeStage(true, 'FAILURE', builder, 'edge')
assert archived == [(smokeArtifact): weights(30)]

// A failed Cypress invocation that leaves its input alone must not re-archive that file.
builder.runCommand = { String command ->
  assert command == 'test:functional'
  throw new IllegalStateException('simulated Cypress failure')
}
try {
  script.runFunctionalStage(true, 'FAILURE', builder, false, 'edge')
  assert false: 'The Cypress failure must propagate'
} catch (IllegalStateException e) {
  assert e.message == 'simulated Cypress failure'
}
assert archived == [(smokeArtifact): weights(30)]

// Functional publishes only its own fresh file, including when Zephyr is enabled.
builder.runCommand = { String command ->
  assert command == 'zephyr:test:functional'
  putFile(functionalFile, JsonOutput.toJson(weights(900)))
}
script.runFunctionalStage(true, 'FAILURE', builder, true, 'edge')
assert archived == [(smokeArtifact): weights(30), (functionalArtifact): weights(900)]

String demoFile = "${weightsDir}/r1ab-legacy-demo-parallel-weights.json"
String demoArtifact = "${weightsDir}/pipeline/r1ab-legacy-demo-parallel-weights.json"
copies.clear()
script.binding.env.JOB_NAME = masterJob
script.binding.params.Functional = false
script.binding.params.LEGACY_DEMO_SUITE = 'R1A_AND_R1B'

// A run with no cached demo weights uses the checked-in seed and leaves it available after a failure.
String demoSeed = new File(demoFile).text
putFile(demoFile, demoSeed)
def seedBeforeRun = files[demoFile].clone()
script.binding.currentBuild.previousCompletedBuild = build(5, 'FAILURE', null) +
  [buildVariables: [NIGHTLY_R1AB_DEMO_WEIGHTS: 'true']]
script.restoreNightlyWeights()
assert copies*.filter == [demoArtifact]
assert files[demoFile] == seedBeforeRun
builder.runCommand = { String command ->
  assert command == 'test:functional:r1ab:parallel'
  assert files[demoFile] == seedBeforeRun
  throw new IllegalStateException('simulated Legacy Demo failure')
}
try {
  script.runR1aAndR1bLegacyDemoStage(true, 'FAILURE', builder, false, 'edge')
  assert false: 'The Legacy Demo failure must propagate'
} catch (IllegalStateException e) {
  assert e.message == 'simulated Legacy Demo failure'
}
assert files[demoFile] == seedBeforeRun
assert !archived.containsKey(demoArtifact)

// The demo restores newer weights even when another stage failed and skips pre-parallel builds.
copies.clear()
def demoBuild = build(6, 'FAILURE', null) + [buildVariables: [NIGHTLY_R1AB_DEMO_WEIGHTS: 'true']]
script.binding.currentBuild.previousCompletedBuild = build(7, 'SUCCESS', demoBuild)
recordedBuilds['6'] = [(demoArtifact): JsonOutput.toJson(weights(700))]
script.restoreNightlyWeights()
assert getWeights(demoFile) == weights(700)
assert copies*.selector == ['6']
assert copies*.filter == [demoArtifact]

// Both nightly entry points use the parallel runner and only publish demo timings.
for (boolean zephyr in [false, true]) {
  builder.runCommand = { String command ->
    assert command == (zephyr ? 'zephyr:test:r1ab_legacy_demo:parallel' : 'test:functional:r1ab:parallel')
    putFile(demoFile, JsonOutput.toJson(weights(800)))
  }
  script.runR1aAndR1bLegacyDemoStage(true, 'FAILURE', builder, zephyr, 'edge')
}
assert script.binding.env.NIGHTLY_R1AB_DEMO_WEIGHTS == 'true'
assert archived == [(smokeArtifact): weights(30), (functionalArtifact): weights(900), (demoArtifact): weights(800)]
println 'Nightly Cypress weight cache regression checks passed.'
