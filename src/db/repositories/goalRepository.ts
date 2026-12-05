import { db } from '../database';
import { LOCAL_USER_ID, type Goal, type GoalContribution } from '../../types/models';

export interface IGoalRepository {
  listGoals(userId?: string): Promise<Goal[]>;
  getGoal(id: string): Promise<Goal | undefined>;
  saveGoal(goal: Goal): Promise<Goal>;
  removeGoal(id: string): Promise<void>;
  listContributions(goalId?: string, userId?: string): Promise<GoalContribution[]>;
  addContribution(contribution: GoalContribution): Promise<GoalContribution>;
}

export const goalRepository: IGoalRepository = {
  async listGoals(userId = LOCAL_USER_ID): Promise<Goal[]> {
    const items = await db.goals.where('userId').equals(userId).toArray();
    return items.sort(
      (a, b) => Number(a.completed) - Number(b.completed) || b.createdAt.localeCompare(a.createdAt)
    );
  },

  async getGoal(id: string): Promise<Goal | undefined> {
    return db.goals.get(id);
  },

  async saveGoal(goal: Goal): Promise<Goal> {
    const record: Goal = {
      ...goal,
      updatedAt: new Date().toISOString(),
    };
    await db.goals.put(record);
    return record;
  },

  async removeGoal(id: string): Promise<void> {
    await db.transaction('rw', db.goals, db.goalContributions, async () => {
      await db.goalContributions.where('goalId').equals(id).delete();
      await db.goals.delete(id);
    });
  },

  async listContributions(goalId?: string, userId = LOCAL_USER_ID): Promise<GoalContribution[]> {
    const items = goalId
      ? await db.goalContributions.where('[userId+goalId]').equals([userId, goalId]).toArray()
      : await db.goalContributions.where('userId').equals(userId).toArray();
    return items.sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
    );
  },

  async addContribution(contribution: GoalContribution): Promise<GoalContribution> {
    await db.goalContributions.put(contribution);
    return contribution;
  },
};
