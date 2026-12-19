// Shared constants for complaint workflow.
const STATUSES = ['Pending', 'In Progress', 'Resolved', 'Rejected'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUS_META = {
  Pending: { cls: 'pending', icon: 'clock' },
  'In Progress': { cls: 'progress', icon: 'activity' },
  Resolved: { cls: 'resolved', icon: 'check' },
  Rejected: { cls: 'rejected', icon: 'x' },
};
const DEPARTMENTS = ['Software Engineering', 'Computer Science', 'Electrical Engineering', 'Management Sciences', 'Mathematics', 'Humanities', 'Other'];
module.exports = { STATUSES, PRIORITIES, STATUS_META, DEPARTMENTS };
