import { Component, Input } from '@angular/core';
import { Game } from '../../service/GameService.service';

@Component({
  selector: 'app-game-card',
  imports: [],
  templateUrl: './game-card.html',
  styleUrl: './game-card.scss',
})
export class GameCard {
  private readonly genreLabels: Record<number, string> = {
    1: 'MOBA',
    2: 'FPS',
    3: 'RPG',
    4: 'Sports',
    5: 'Racing',
    6: 'Fighting',
    7: 'Puzzle',
    8: 'Adventure',
    9: 'Survival',
    10: 'Strategy',
    11: 'Battle Royale',
    12: 'Sandbox',
    13: 'Hero Shooter',
    14: 'Horror',
    15: 'Platformer',
    16: 'Party',
  };

  @Input() game: Game | null = null;

  getModeLabel(): string {
    if (!this.game) {
      return 'Unknown mode';
    }

    if (this.game.singlePlayer && this.game.multiPlayer) {
      return 'Solo + Squad';
    }

    if (this.game.multiPlayer) {
      return 'Squad Focused';
    }

    return 'Solo Focused';
  }

  getGenreLabel(): string {
    if (!this.game?.primaryGenreId) {
      return 'Genre TBD';
    }

    return this.genreLabels[this.game.primaryGenreId] ?? `Genre ${this.game.primaryGenreId}`;
  }
}
