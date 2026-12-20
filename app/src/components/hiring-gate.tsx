import type { ReactNode } from 'react';

import { Empty, Header, Loading, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useHiringAccess } from '@/lib/hiring/queries';

/** Shows its children only to the owner and the hiring team (or the owner alone with ownerOnly). */
export function HiringGate({ title, ownerOnly, children }: { title: string; ownerOnly?: boolean; children: ReactNode }) {
  const { isOwner } = useAuth();
  const { allowed, loading } = useHiringAccess();
  if (loading) return <Loading />;
  if (ownerOnly ? !isOwner : !allowed) {
    return (
      <Screen nested>
        <Header eyebrow="Hiring" title={title} />
        <Empty title="Not open for you" detail={ownerOnly ? 'Only the owner can open this page.' : 'The owner can add you to the hiring team from Hiring › Interviewers.'} />
      </Screen>
    );
  }
  return <>{children}</>;
}
