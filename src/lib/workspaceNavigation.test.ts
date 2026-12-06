import { describe, expect, it } from 'vitest';
import { getWorkspaceNavigation } from './workspaceNavigation';

describe('workspace navigation', () => {
  it('shows the IPF Rulebook link in both workspaces with role-scoped routes', () => {
    expect(getWorkspaceNavigation('coach')).toContainEqual({ label: 'IPF Rulebook', to: '/coach/rulebook' });
    expect(getWorkspaceNavigation('athlete')).toContainEqual({ label: 'IPF Rulebook', to: '/athlete/rulebook' });
  });

  it('shows the Philippine Records link in both workspaces with role-scoped routes', () => {
    expect(getWorkspaceNavigation('coach')).toContainEqual({ label: 'Records', to: '/coach/records' });
    expect(getWorkspaceNavigation('athlete')).toContainEqual({ label: 'Records', to: '/athlete/records' });
  });

  it('preserves the existing role destinations', () => {
    expect(getWorkspaceNavigation('coach').map(({ label }) => label)).toEqual([
      'Dashboard', 'Programs', 'Daily Check-In', 'Athletes', 'Exercises', 'Calculators', 'IPF Rulebook', 'Records', 'Profile', 'Settings',
    ]);
    expect(getWorkspaceNavigation('athlete').map(({ label }) => label)).toEqual([
      'Program', 'Train', 'Daily Check-In', 'Calculators', 'IPF Rulebook', 'Records', 'Profile', 'Settings',
    ]);
  });
});
