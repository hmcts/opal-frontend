import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../../routing/constants/fines-acc-write-off-routing-paths.constant';

@Component({
  selector: 'app-fines-acc-write-off-placeholder',
  imports: [RouterLink],
  template: `
    <div class="govuk-grid-column-full">
      <a class="govuk-back-link" [routerLink]="backLink">Back</a>
      <h1 class="govuk-heading-l">{{ heading }}</h1>
      <p class="govuk-body">This step is not available yet.</p>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffPlaceholderComponent {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  protected readonly heading = this.data['title'] as string;
  protected readonly backLink = `../../${this.data['backTo'] ?? FINES_ACC_WRITE_OFF_ROUTING_PATHS.selectType}`;
}
