import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../models/streamfollows.models';

@Component({
  selector: 'app-sidebar-discovery',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sidebar-discovery.component.html',
  styleUrls: ['./sidebar-discovery.component.css']
})
export class SidebarDiscoveryComponent {
  @Input() leaderboard: UserProfile[] = [];
  @Input() matchmakingList: UserProfile[] = [];
  @Output() toastRequested = new EventEmitter<string>();

  triggerToast(msg: string): void {
    this.toastRequested.emit(msg);
  }
}
