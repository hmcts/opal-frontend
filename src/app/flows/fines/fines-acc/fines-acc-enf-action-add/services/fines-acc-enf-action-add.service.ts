import { inject, Injectable } from '@angular/core';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { IAbstractFormBaseFieldErrors } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base/interfaces';
import { IGovUkSelectOptions } from '@hmcts/opal-frontend-common/components/govuk/govuk-select/interfaces';
import { FINES_ACC_ENF_ACTION_ADD_CONTROL_PREFIX } from '../constants/fines-acc-enf-action-add-control-prefix.constant';
import { FINES_ACC_ENF_ACTION_ADD_FORM_CONTROL_NAMES } from '../constants/fines-acc-enf-action-add-control-names.constant';
import { FINES_ACC_ENF_ACTION_ADD_FIELD_TYPE_ALIASES } from '../constants/fines-acc-enf-action-add-field-type-aliases.constant';
import { FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES } from '../constants/fines-acc-enf-action-add-field-types.constant';
import { FINES_ACC_ENF_ACTION_ADD_MENU_FIELD_TYPES } from '../constants/fines-acc-enf-action-add-menu-field-types.constant';
import { FINES_ACC_ENF_ACTION_ADD_TEXT_FIELD_TYPES } from '../constants/fines-acc-enf-action-add-text-field-types.constant';
import {
  getWelshResponseBaseName,
  isWelshEnforcementParameter,
  labelWelshEnforcementParameter,
} from '../utils/fines-acc-enf-action-welsh-parameter.utils';
import { IFinesAccEnfActionAddFormField } from '../interfaces/fines-acc-enf-action-add-form-field.interface';
import { IFinesAccEnfActionAddFormStructure } from '../interfaces/fines-acc-enf-action-add-form-structure.interface';
import { IFinesAccEnfActionAddResultParam } from '../interfaces/fines-acc-enf-action-add-result-param.interface';
import { TFinesAccEnfActionAddFieldType } from '../types/fines-acc-enf-action-add-field-type.type';

const CONTROL_NAMES = FINES_ACC_ENF_ACTION_ADD_FORM_CONTROL_NAMES;
const FIELD_TYPES = FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES;
const FIELD_TYPE_ALIASES = FINES_ACC_ENF_ACTION_ADD_FIELD_TYPE_ALIASES;

@Injectable({
  providedIn: 'root',
})
export class FinesAccEnfActionAddService {
  private readonly dateService = inject(DateService);
  /**
   * Determines whether a dynamic result parameter is mandatory.
   */
  private isRequired(param: IFinesAccEnfActionAddResultParam): boolean {
    return this.isTruthy(param.mandatory);
  }

  /**
   * Parses result parameter JSON from reference data and falls back to an empty list if invalid.
   */
  private parseResultParams(resultParameters: string | undefined): IFinesAccEnfActionAddResultParam[] {
    if (!resultParameters) return [];

    try {
      const parsed = JSON.parse(resultParameters);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  /**
   * Maps one backend definition to its dynamic form field.
   */
  private mapParamToField(
    param: IFinesAccEnfActionAddResultParam,
    controlName: string,
  ): IFinesAccEnfActionAddFormField {
    const isWelsh = isWelshEnforcementParameter(param.name);
    return {
      controlName,
      parameterName: param.name,
      label: isWelsh ? labelWelshEnforcementParameter(param.prompt) : param.prompt,
      type: this.mapFieldType(param.type, param.max),
      required: this.isRequired(param),
      min: this.mapLimit(param.min),
      max: this.mapLimit(param.max),
      hint: isWelsh
        ? param.hint?.replace(/\bwelsh\b/g, 'Welsh') || 'Provide a Welsh version for the defendant'
        : param.hint,
      options: this.mapOptions(param.options),
      apiData: param.apidata,
    };
  }

  private mapLimit(limit: number | string | undefined): number | string | undefined {
    return typeof limit === 'string' && /^-?\d+(\.\d+)?$/.test(limit.trim()) ? Number(limit) : limit;
  }

  /**
   * Normalises API field type strings to the field types rendered by the add-action form.
   */
  private mapFieldType(type: string, maxLength?: string | number): TFinesAccEnfActionAddFieldType {
    const normalizedType = type.toLowerCase().trim();

    if (this.isApiFieldType(FIELD_TYPE_ALIASES.decimal, normalizedType)) {
      return FIELD_TYPES.decimal;
    }

    if (this.isApiFieldType(FIELD_TYPE_ALIASES.textarea, normalizedType)) {
      return FIELD_TYPES.textarea;
    }

    if (this.isApiFieldType(FIELD_TYPE_ALIASES.text, normalizedType)) {
      if (Number(maxLength) === 1000) {
        return FIELD_TYPES.textarea;
      }
      return FIELD_TYPES.text;
    }

    if (this.isApiFieldType(FIELD_TYPE_ALIASES.menuRadio, normalizedType)) {
      return FIELD_TYPES.menuRadio;
    }

    if (this.isApiFieldType(FIELD_TYPE_ALIASES.menuAutocomplete, normalizedType)) {
      return FIELD_TYPES.menuAutocomplete;
    }

    if (this.isApiFieldType(FIELD_TYPE_ALIASES.menuCheckbox, normalizedType)) {
      return FIELD_TYPES.menuCheckbox;
    }

    if (this.isApiFieldType(FIELD_TYPE_ALIASES.date, normalizedType)) {
      return FIELD_TYPES.date;
    }

    if (this.isApiFieldType(FIELD_TYPE_ALIASES.integer, normalizedType)) {
      return FIELD_TYPES.integer;
    }

    return FIELD_TYPES.text;
  }

  /**
   * Converts API menu option shapes into GOV.UK-compatible option objects.
   */
  private mapOptions(options: IFinesAccEnfActionAddResultParam['options']): IGovUkSelectOptions[] {
    if (!options) return [];

    if (Array.isArray(options)) {
      return options.map((option) =>
        typeof option === 'string' ? { value: option, name: option } : { value: option.value, name: option.name },
      );
    }

    return Object.entries(options).map(([value, name]) => ({ value, name }));
  }

  /**
   * Checks a normalized API field type against a supported alias list.
   */
  private isApiFieldType(aliases: readonly string[], normalizedType: string): boolean {
    return aliases.includes(normalizedType);
  }

  /**
   * Checks a mapped field type against a grouped field type list.
   */
  private isFieldType(
    fieldTypes: readonly TFinesAccEnfActionAddFieldType[],
    type: TFinesAccEnfActionAddFieldType,
  ): boolean {
    return fieldTypes.includes(type);
  }

  /**
   * Builds the reactive-form control name for a dynamic API parameter.
   */
  private getControlName(parameterName: string): string {
    return `${FINES_ACC_ENF_ACTION_ADD_CONTROL_PREFIX}${parameterName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`;
  }

  /**
   * Keeps the usual control name when available and disambiguates names that normalise identically.
   */
  private allocateControlName(preferredName: string, usedNames: Set<string>): string {
    let name = preferredName;
    let suffix = 2;
    while (usedNames.has(name)) {
      name = `${preferredName}_${suffix++}`;
    }
    usedNames.add(name);
    return name;
  }

  private addCheckboxControls(field: IFinesAccEnfActionAddFormField, usedNames: Set<string>): void {
    if (field.type === FIELD_TYPES.menuCheckbox) {
      field.checkboxControls = field.options.map((option) => {
        const suffix = String(option.value)
          .replace(/[^a-zA-Z0-9]/g, '_')
          .toLowerCase();
        const controlName = this.allocateControlName(`${field.controlName}_${suffix}`, usedNames);
        return { controlName, option };
      });
    }
  }

  /**
   * Builds validation error messages for one dynamic field.
   */
  private buildDynamicFieldErrors(field: IFinesAccEnfActionAddFormField): IAbstractFormBaseFieldErrors[string] {
    if (this.isFieldType(FINES_ACC_ENF_ACTION_ADD_MENU_FIELD_TYPES, field.type)) {
      return {
        required: {
          message: `Select a/an ${field.label}`,
          priority: 1,
        },
        max: {
          message: `Select ${field.max} or fewer options for ${field.label}`,
          priority: 2,
        },
        min: {
          message: `Select at least ${field.min} options for ${field.label}`,
          priority: 3,
        },
      };
    }

    switch (field.type) {
      case FIELD_TYPES.date:
        return this.buildDateFieldErrors(field.label, field.min, field.max);
      case FIELD_TYPES.decimal:
        return this.buildDecimalFieldErrors(field.label, field.min);
      case FIELD_TYPES.integer:
        return {
          required: {
            message: `Enter a/an ${field.label}`,
            priority: 1,
          },
          numericalTextPattern: {
            message: 'Enter only numbers',
            priority: 2,
          },
          min: {
            message: `${field.label} must be ${field.min} or more`,
            priority: 3,
          },
          max: {
            message: `${field.label} must be ${field.max} or less`,
            priority: 4,
          },
        };
      default:
        return {
          required: {
            message: `Enter a/an ${field.label}`,
            priority: 1,
          },
          maxlength: {
            message: `${field.label} must be ${field.max} characters or fewer`,
            priority: 2,
          },
          singleAsciiCharacters: {
            message: `${field.label} must only include letters a to z, numbers 0-9 and certain special characters (such as hyphens, spaces, apostrophes and commas)`,
            priority: 3,
          },
          minlength: {
            message: `${field.label} must be ${field.min} characters or more`,
            priority: 4,
          },
          pairedLanguage: {
            message: `Enter a/an ${field.label}`,
            priority: 5,
          },
        };
    }
  }

  /**
   * Builds validation error messages shared by date fields.
   */
  private buildDateFieldErrors(
    label: string,
    min?: number | string,
    max?: number | string,
  ): IAbstractFormBaseFieldErrors[string] {
    return {
      required: {
        message: `Enter a/an ${label}`,
        priority: 1,
      },
      invalidDateFormat: {
        message: 'Date must be in the format DD/MM/YYYY',
        priority: 2,
      },
      invalidDate: {
        message: 'Enter a valid date',
        priority: 3,
      },
      ...(typeof min === 'string' && this.dateService.isValidDate(min, 'yyyy-MM-dd')
        ? { dateMin: { message: `${label} must be on or after ${this.formatDateBoundary(min)}`, priority: 4 } }
        : {}),
      ...(typeof max === 'string' && this.dateService.isValidDate(max, 'yyyy-MM-dd')
        ? { dateMax: { message: `${label} must be on or before ${this.formatDateBoundary(max)}`, priority: 5 } }
        : {}),
    };
  }

  private formatDateBoundary(value: string): string {
    return this.dateService.getFromFormatToFormat(value, 'yyyy-MM-dd', 'dd/MM/yyyy');
  }

  /**
   * Builds validation error messages shared by decimal fields.
   */
  private buildDecimalFieldErrors(label: string, min?: number | string): IAbstractFormBaseFieldErrors[string] {
    return {
      required: {
        message: `Enter a/an ${label}`,
        priority: 1,
      },
      numericalTextPattern: {
        message: 'Enter only numbers',
        priority: 2,
      },
      invalidAmountValue: {
        message: 'Enter only numbers',
        priority: 2,
      },
      invalidDecimal: {
        message: 'Enter amount as 2 decimal places, such as 100.99',
        priority: 3,
      },
      invalidAmount: {
        message: 'Enter amount as 2 decimal places, such as 100.99',
        priority: 3,
      },
      max: {
        message: `${label} must be less than or equal to the maximum amount`,
        priority: 4,
      },
      min: {
        message: `${label} must be ${min} or more`,
        priority: 5,
      },
    };
  }

  /**
   * Normalises boolean-like API values.
   */
  private isTruthy(value: boolean | string | undefined): boolean {
    return value === true || value?.toString().toLowerCase() === 'true';
  }

  /**
   * Checks whether a control value contains meaningful content.
   */
  private hasValue(value: unknown): boolean {
    if (typeof value === 'string') {
      return value.trim() !== '';
    }

    return typeof value === 'number' || typeof value === 'boolean';
  }

  /**
   * Adds or removes one paired-language validation error without clobbering other errors.
   */
  private setPairError(control: AbstractControl | null | undefined, errorKey: string, shouldSet: boolean): void {
    if (!control) return;

    const errors = { ...control.errors };
    if (shouldSet && !errors[errorKey]) {
      control.setErrors({ ...errors, [errorKey]: true });
    } else if (!shouldSet && errors[errorKey]) {
      delete errors[errorKey];
      control.setErrors(Object.keys(errors).length ? errors : null);
    }
  }

  /**
   * Uses the form's reference-data prompts as labels for enforcement response details.
   */
  public getResultParameterLabels(resultParameters: string | undefined): ReadonlyMap<string, string> {
    return new Map(
      this.parseResultParams(resultParameters)
        .filter((param) => typeof param?.name === 'string' && typeof param?.prompt === 'string' && param.prompt.trim())
        .map(({ name, prompt }) => [
          name,
          isWelshEnforcementParameter(name) ? labelWelshEnforcementParameter(prompt) : prompt.trim(),
        ]),
    );
  }

  /**
   * Maps the result parameter JSON string into the dynamic form structure used by the add screen.
   */
  public mapResultParamsToFormStructure(resultParameters: string | undefined): IFinesAccEnfActionAddFormStructure {
    const usedNames = new Set<string>(Object.values(CONTROL_NAMES));
    const fields = this.parseResultParams(resultParameters).map((param) =>
      this.mapParamToField(param, this.allocateControlName(this.getControlName(param.name), usedNames)),
    );
    fields.forEach((field) => this.addCheckboxControls(field, usedNames));
    return { fields };
  }

  /** Builds validators for explicit English and Welsh text pairs. */
  public buildPairedLanguageValidators(fields: IFinesAccEnfActionAddFormField[]): ValidatorFn[] {
    const textFields = fields.filter((field) =>
      this.isFieldType(FINES_ACC_ENF_ACTION_ADD_TEXT_FIELD_TYPES, field.type),
    );
    const fieldsByName = new Map(textFields.map((field) => [field.parameterName, field]));
    return textFields
      .filter((field) => isWelshEnforcementParameter(field.parameterName))
      .flatMap((welshField) => {
        const englishName = getWelshResponseBaseName(welshField.parameterName);
        const englishField = englishName && fieldsByName.get(englishName);
        return englishField ? [this.pairedLanguageValidator(englishField.controlName, welshField.controlName)] : [];
      });
  }

  /**
   * Builds field-level validation copy for the dynamically generated fields and payment terms section.
   */
  public buildFieldErrors(fields: IFinesAccEnfActionAddFormField[]): IAbstractFormBaseFieldErrors {
    const fieldErrors = fields.reduce<IAbstractFormBaseFieldErrors>((errors, field) => {
      errors[field.controlName] = this.buildDynamicFieldErrors(field);

      return errors;
    }, {});

    return {
      ...fieldErrors,
      [CONTROL_NAMES.addPaymentTerms]: {
        required: {
          message: 'Select whether you want to change existing payment terms',
          priority: 1,
        },
      },
      [CONTROL_NAMES.paymentTerms]: {
        required: {
          message: 'Select payment terms',
          priority: 1,
        },
      },
      [CONTROL_NAMES.payByDate]: this.buildDateFieldErrors('Pay by date'),
      [CONTROL_NAMES.instalmentAmount]: this.buildDecimalFieldErrors('Instalment'),
      [CONTROL_NAMES.instalmentPeriod]: {
        required: {
          message: 'Select frequency',
          priority: 1,
        },
      },
      [CONTROL_NAMES.startDate]: this.buildDateFieldErrors('Start date'),
      [CONTROL_NAMES.lumpSumAmount]: this.buildDecimalFieldErrors('Lump sum'),
      [CONTROL_NAMES.daysInDefault]: {
        numericalTextPattern: {
          message: 'Enter only numbers',
          priority: 1,
        },
      },
      [CONTROL_NAMES.dateDaysInDefaultImposed]: this.buildDateFieldErrors('Date days in default were last imposed'),
    };
  }

  /**
   * Validator used for paired English/Welsh text controls.
   */
  public pairedLanguageValidator(englishControlName: string, welshControlName: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const englishControl = control.get(englishControlName);
      const welshControl = control.get(welshControlName);
      const englishValue = this.hasValue(englishControl?.value);
      const welshValue = this.hasValue(welshControl?.value);

      this.setPairError(englishControl, 'pairedLanguage', welshValue && !englishValue);
      this.setPairError(welshControl, 'pairedLanguage', englishValue && !welshValue);

      return null;
    };
  }
}
