import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Activity data is required');
  const body = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (!isObjectId(body.userId) || !isObjectId(body.teamId)) throw httpError(400, 'A valid userId and teamId are required');
  if (typeof body.type !== 'string' || !body.type.trim()) throw httpError(400, 'Activity type is required');
  if (typeof body.minutes !== 'number' || !Number.isFinite(body.minutes) || body.minutes < 1) throw httpError(400, 'Minutes must be a positive number');
  const [user, team] = await Promise.all([User.findById(body.userId), Team.findById(body.teamId)]);
  if (!user || !team) throw httpError(404, 'User or team not found');
  if (!user.team || user.team.toString() !== team._id.toString()) throw httpError(400, 'User is not assigned to the submitted team');
  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: body.type.trim(),
    minutes: body.minutes,
    points: body.minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Team data is required');
  const body = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof body.name !== 'string' || !body.name.trim()) throw httpError(400, 'Team name is required');
  if (typeof body.mascot !== 'string' || !body.mascot.trim()) throw httpError(400, 'Team mascot is required');
  if (body.members !== undefined && !Array.isArray(body.members)) throw httpError(400, 'Team members must be an array');
  const memberIds = body.members as unknown[] | undefined;
  if (memberIds?.some((id) => !isObjectId(id))) throw httpError(400, 'Team members must contain valid user IDs');
  if (memberIds?.length) {
    const count = await User.countDocuments({ _id: { $in: memberIds } });
    if (count !== memberIds.length) throw httpError(404, 'One or more team members were not found');
  }
  const team = await Team.create({ name: body.name.trim(), mascot: body.mascot.trim(), members: memberIds ?? [] });
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((entry) => entry._id) } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));
  return totals
    .map((entry) => ({ teamName: teamNames.get(entry._id.toString()) ?? 'Unknown team', totalPoints: entry.totalPoints }))
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase().replace(/%40/g, '@') }).lean();
  if (!user) throw httpError(404, 'User not found');
  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const focus = recentActivity?.type === 'run' ? 'endurance'
    : recentActivity?.type === 'strength' ? 'strength'
    : user.fitnessGoal;
  const match = await Workout.findOne({ focus }).lean();
  const workout = match ?? await Workout.findOne({}).lean();
  if (!workout) return [];
  const reason = recentActivity
    ? `Build ${workout.focus} based on your recent ${recentActivity.type} activity.`
    : `Build ${workout.focus} based on your ${user.fitnessGoal} fitness goal.`;
  return [{ ...workout, reason }];
}

export { User };
