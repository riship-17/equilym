import { Component, input } from '@angular/core';

import { AppointmentStatus } from '../../core/models';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge badge-{{ status().toLowerCase() }}">{{ label() }}</span>`,
})
export class StatusBadgeComponent {

  readonly status = input.required<AppointmentStatus>();

  protected label(): string {
    return this.status() === 'IN_PROGRESS' ? 'IN PROGRESS' : this.status();
  }
}
