import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { UserCard } from '../user-card/user-card';
import { UserService } from '../../service/UserService.service';
import { UserFormComponent } from "../user-form-component/user-form-component";
import { UpdateUserFormComponent } from "../update-user-form-component/update-user-form-component";
import { GameService } from '../../service/GameService.service';

@Component({
  selector: 'app-dashboard-component',
  imports: [
    UserCard,
    UserFormComponent,
    UpdateUserFormComponent
],
  templateUrl: './dashboard-component.html',
  styleUrl: './dashboard-component.scss',
})
export class DashboardComponent implements OnInit {

  private readonly userService = inject(UserService);
  private readonly gameService = inject(GameService);
  readonly users = this.userService.UserCards;
  readonly games = this.gameService.GameCards;
  readonly profileCount = computed(() => this.users().length);
  readonly libraryCount = computed(() => this.games().length);
  readonly totalSelections = computed(() =>
    this.users().reduce((total, user) => total + (user.gameIds?.length ?? 0), 0));
  readonly highActivityProfiles = computed(() =>
    this.users().filter(user => (user.gameIds?.length ?? 0) >= 4).length);
  readonly deleteError = signal('');
  readonly deleteSuccess = signal('');
  
  ngOnInit(): void {
    this.loadDashboardData();
  }

  private loadDashboardData(): void {
    this.userService.getUsersFromBackend();
    this.gameService.getGamesFromBackend();
  }

  refreshDashboard(): void {
    this.deleteError.set('');
    this.deleteSuccess.set('');
    this.loadDashboardData();
  }

  submitDelete(rawUserId: string): void {
    const userId = Number(rawUserId.trim());

    if (!Number.isInteger(userId) || userId <= 0) {
      this.deleteSuccess.set('');
      this.deleteError.set('Enter a valid positive user ID before deleting a profile.');
      return;
    }

    this.deleteUser(userId);
  }

  deleteUser(userId: number): void {
    this.deleteError.set('');
    this.deleteSuccess.set('');

    this.userService.deleteUser(userId).subscribe({
      next: () => {
        console.log(`User with ID ${userId} deleted successfully.`);
        this.deleteSuccess.set(`Profile #${userId} was removed successfully.`);
        this.loadDashboardData();
      },
      error: (err) => {
        console.error(`Error deleting user with ID ${userId}:`, err);
        const message = err?.error?.message ?? err?.message ?? 'Unable to delete that profile.';
        this.deleteError.set(message);
      }
    });
  }
}
