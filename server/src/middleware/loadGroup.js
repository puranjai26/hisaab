import { Group } from '../models/Group.js';
import { ApiError } from '../utils/ApiError.js';

// Finds the group by id AND owner. Another user's group gives 404,
// so nobody learns that it exists. Sets req.group.
export async function loadGroup(req, res, next) {
  const group = await Group.findOne({ _id: req.params.groupId, owner: req.userId });
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }
  req.group = group;
  next();
}
