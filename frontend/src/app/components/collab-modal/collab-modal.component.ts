import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RoleNeededEnum } from '../../models/streamfollows.models';

@Component({
  selector: 'app-collab-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './collab-modal.component.html',
  styleUrls: ['./collab-modal.component.css']
})
export class CollabModalComponent {
  @Input() show = false;
  @Input() newCollab = {
    title: '',
    description: '',
    roleNeeded: RoleNeededEnum.EDITOR,
    category: ''
  };

  RoleNeededEnum = RoleNeededEnum;

  @Output() close = new EventEmitter<void>();
  @Output() submit = new EventEmitter<void>();

  closeModal(): void {
    this.close.emit();
  }

  submitCollab(): void {
    this.submit.emit();
  }
}
