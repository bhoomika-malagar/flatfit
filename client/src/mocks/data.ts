/**
 * Sample data for the Admin page only.
 * Stage 7 (trust & safety) replaces this with real verification requests and reports.
 */
export const adminQueue = {
  verifications: [
    { id: 'v1', name: 'Sneha', docType: 'College ID', submitted: '2 hours ago' },
    { id: 'v2', name: 'Karthik', docType: 'Employee ID', submitted: '5 hours ago' },
    { id: 'v3', name: 'Priyanka', docType: 'Aadhaar (masked)', submitted: 'Yesterday' },
  ],
  reports: [
    {
      id: 'r1',
      reporter: 'Ananya',
      target: 'Rahul',
      reason: 'Asked for deposit before meeting',
      status: 'OPEN',
    },
    {
      id: 'r2',
      reporter: 'Meera',
      target: 'Vikram',
      reason: 'Fake listing photos',
      status: 'OPEN',
    },
    { id: 'r3', reporter: 'Riya', target: 'Akash', reason: 'Rude messages', status: 'RESOLVED' },
  ],
  stats: { users: 1284, verified: 61, matchesThisWeek: 342, openReports: 2 },
};
