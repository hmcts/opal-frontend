import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { getWriteOffImpositionsUrl } from '../fines-acc-write-off-navigation';

@Component({
  selector: 'app-fines-acc-write-off-entry-placeholder',
  imports: [RouterLink],
  template: `
    <div class="govuk-grid-column-full">
      <a class="govuk-back-link" [routerLink]="impositionsUrl">Back</a>
      <h1 class="govuk-heading-l">{{ heading }}</h1>
      <p class="govuk-body">This step is not available yet.</p>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffEntryPlaceholderComponent {
  private readonly route = inject(ActivatedRoute);

  protected readonly heading = this.route.snapshot.data['title'] as string;
  protected readonly impositionsUrl = getWriteOffImpositionsUrl(
    inject(Router),
    Number(this.route.snapshot.paramMap.get('accountId')),
  );
}
