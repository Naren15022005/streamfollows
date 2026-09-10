import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../models/streamfollows.models';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent {
  @Input() currentUser!: UserProfile;
  @Input() isLoggedIn = false;
  @Input() currentPage: 'HOME' | 'COMMUNITY' = 'HOME';

  @Output() openModalRequested = new EventEmitter<void>();
  @Output() openAuthModal = new EventEmitter<'LOGIN' | 'REGISTER'>();
  @Output() pageChanged = new EventEmitter<'HOME' | 'COMMUNITY'>();

  requestModal(): void {
    this.openModalRequested.emit();
  }

  requestAuth(mode: 'LOGIN' | 'REGISTER'): void {
    this.openAuthModal.emit(mode);
  }

  changePage(page: 'HOME' | 'COMMUNITY'): void {
    this.pageChanged.emit(page);
  }
}
