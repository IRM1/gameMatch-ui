import { Component, inject, Input } from '@angular/core';
import { User } from '../../service/UserService.service';
import { GameService } from '../../service/GameService.service';
import { GameCard } from '../game-card/game-card';

@Component({
  selector: 'app-user-card-detail',
  imports: [
    GameCard
  ],
  templateUrl: './user-card-detail.html',
  styleUrl: './user-card-detail.scss',
})
export class UserCardDetail {

  public readonly gameService = inject(GameService);
  public games = this.gameService.GameCards;
  private readonly consoleLabels: Record<number, string> = {
    1: 'PlayStation',
    2: 'Nintendo',
    3: 'Xbox',
    4: 'PC',
  };

  @Input() user: User | null = null;

  getConsoleLabel(consoleId?: number): string {
    if (!consoleId) {
      return 'Console not set';
    }

    return this.consoleLabels[consoleId] ?? `Console ${consoleId}`;
  }

  getGameCount(): number {
    return this.user?.gameIds?.length ?? 0;
  }
}
