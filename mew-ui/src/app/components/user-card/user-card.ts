import { Component, inject } from '@angular/core';
import { User, UserService } from '../../service/UserService.service';
import { UserCardDetail } from '../user-card-detail/user-card-detail';

@Component({
  selector: 'app-user-card',
  standalone: true,
  imports: [
    UserCardDetail
  ],
  templateUrl: './user-card.html',
  styleUrl: './user-card.scss',
})

export class UserCard {

  public userService: UserService = inject(UserService);
  public users = this.userService.UserCards;

  public trackUserById(index: number, user: User): number {
    return user.userId;
  }
}
