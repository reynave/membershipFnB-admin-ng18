import { Routes } from '@angular/router';
import { AdminShellComponent } from './core/layout/admin-shell.component';
import { LoginPage } from './features/auth/login/login.page';
import { MembersListPage } from './features/members/list/members-list.page';
import { MemberDetailPage } from './features/members/detail/member-detail.page';
import { RedemptionsListPage } from './features/redemptions/list/redemptions-list.page';
import { RedemptionDetailPage } from './features/redemptions/detail/redemption-detail.page';
import { TiersListPage } from './features/tiers/list/tiers-list.page';
import { TransactionsListPage } from './features/transactions/list/transactions-list.page';
import { TransactionDetailPage } from './features/transactions/detail/transaction-detail.page';
import { UsersListPage } from './features/users/list/users-list.page';
import { UserDetailPage } from './features/users/detail/user-detail.page';
import { VouchersListPage } from './features/vouchers/list/vouchers-list.page';
import { VoucherDetailPage } from './features/vouchers/detail/voucher-detail.page';
import { PromosListPage } from './features/promos/list/promos-list.page';
import { PromoDetailPage } from './features/promos/detail/promo-detail.page';
import { ReportsPage } from './features/reports/reports.page';
import { SalesPage } from './features/sales/sales.page';
import { PointsListPage } from './features/points/list/points-list.page';
import { PointDetailPage } from './features/points/detail/point-detail.page';
import { IgourmetePage } from './features/igourmete/igourmete.page';
import { IgourmeteBatchPage } from './features/igourmete/batch/igourmete-batch.page';
import { EpicposPage } from './features/epicpos/epicpos.page';
import { EpicposBatchPage } from './features/epicpos/batch/epicpos-batch.page';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
	{ path: 'login', component: LoginPage },
	{
		path: '',
		component: AdminShellComponent,
		canActivate: [authGuard],
		children: [
			{ path: '', redirectTo: 'members', pathMatch: 'full' },
			{ path: 'members', component: MembersListPage },
			{ path: 'members/:id', component: MemberDetailPage },
			{ path: 'redemptions', component: RedemptionsListPage },
			{ path: 'redemptions/:id', component: RedemptionDetailPage },
			{ path: 'tiers', component: TiersListPage },
			{ path: 'transactions', component: TransactionsListPage },
			{ path: 'transactions/:id', component: TransactionDetailPage },
			{ path: 'sales', component: SalesPage },
			{ path: 'vouchers', component: VouchersListPage },
			{ path: 'vouchers/:id', component: VoucherDetailPage },
			{ path: 'promos', component: PromosListPage },
			{ path: 'promos/:id', component: PromoDetailPage },
			{ path: 'users', component: UsersListPage },
			{ path: 'users/:id', component: UserDetailPage },
			{ path: 'reports', component: ReportsPage },
			{ path: 'point', component: PointsListPage },
			{ path: 'point/:id', component: PointDetailPage },
			{ path: 'igourmete', component: IgourmetePage },
			{ path: 'igourmete/:batchId', component: IgourmeteBatchPage },

			{ path: 'epicpos', component: EpicposPage },
			{ path: 'epicpos/:batchId', component: EpicposBatchPage },

		]
	},
	{ path: '**', redirectTo: 'login' }
];
