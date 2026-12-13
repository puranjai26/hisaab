import { Router } from 'express';
import { loadGroup } from '../middleware/loadGroup.js';
import { validate } from '../middleware/validate.js';
import { createGroupSchema, addMemberSchema } from '../validators/group.js';
import { expenseSchema } from '../validators/expense.js';
import { settlementSchema } from '../validators/settlement.js';
import * as groups from '../controllers/groups.js';
import * as expenses from '../controllers/expenses.js';
import * as settlements from '../controllers/settlements.js';
import { getBalances } from '../controllers/balances.js';

// Everything under /api/groups. app.js puts requireAuth in front of this router.
// Order for routes with a group id: loadGroup, then validate, then the controller.
export const groupsRouter = Router();

groupsRouter.get('/', groups.listGroups);
groupsRouter.post('/', validate(createGroupSchema), groups.createGroup);
groupsRouter.get('/:groupId', loadGroup, groups.getGroup);
groupsRouter.delete('/:groupId', loadGroup, groups.deleteGroup);

groupsRouter.post('/:groupId/members', loadGroup, validate(addMemberSchema), groups.addMember);
groupsRouter.delete('/:groupId/members/:memberId', loadGroup, groups.removeMember);

groupsRouter.get('/:groupId/expenses', loadGroup, expenses.listExpenses);
groupsRouter.post('/:groupId/expenses', loadGroup, validate(expenseSchema), expenses.createExpense);
groupsRouter.delete('/:groupId/expenses/:expenseId', loadGroup, expenses.deleteExpense);

groupsRouter.get('/:groupId/balances', loadGroup, getBalances);

groupsRouter.get('/:groupId/settlements', loadGroup, settlements.listSettlements);
groupsRouter.post('/:groupId/settlements', loadGroup, validate(settlementSchema), settlements.createSettlement);
groupsRouter.delete('/:groupId/settlements/:settlementId', loadGroup, settlements.deleteSettlement);
