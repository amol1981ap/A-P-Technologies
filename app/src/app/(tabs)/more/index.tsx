import { router } from 'expo-router';
import { View } from 'react-native';

import { Body, Button, Card, Chip, Header, Label, LinkRow, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { ROLE_LABEL, useAuth } from '@/lib/auth';
import { useHiringAccess } from '@/lib/hiring/queries';
import { displayLogin } from '@/lib/login';

export default function MoreScreen() {
  const { profile, session, role, isOwner, signOut } = useAuth();
  const hiring = useHiringAccess();
  const canSeeParties = role === 'owner' || role === 'sales' || role === 'despatch';

  return (
    <Screen>
      <Header title="More" />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Body weight="semibold" size={17}>{profile?.full_name || 'You'}</Body>
          <Body muted size={13}>{displayLogin(session?.user.email)}</Body>
        </View>
        {role ? <Chip>{ROLE_LABEL[role]}</Chip> : null}
      </Card>

      <Card style={{ paddingVertical: Spacing.one, marginTop: Spacing.two }}>
        <LinkRow first title="Business Brain" detail="Ask about sales, orders, stock or money and get today’s brief" onPress={() => router.push('/more/brain')} />
        {isOwner ? <LinkRow title="Brain profile" detail="What the Brain knows about the business, lead reads and cost" onPress={() => router.push('/more/brain-profile')} /> : null}
      </Card>

      <Card style={{ paddingVertical: Spacing.one, marginTop: Spacing.two }}>
        <LinkRow first title="Academy" detail="Training videos for each position, with progress and pace" onPress={() => router.push('/academy')} />
        <LinkRow title="Transparency Centre" detail="Everyone’s training, points and work numbers side by side" onPress={() => router.push('/academy/transparency')} />
        {isOwner ? <LinkRow title="Training dashboard" detail="Who is on track, behind or stalled, and hours learned" onPress={() => router.push('/academy/dashboard')} /> : null}
        {isOwner ? <LinkRow title="Questions to answer" detail="Training questions the videos could not answer, and the FAQ" onPress={() => router.push('/academy/doubts')} /> : null}
        {isOwner ? <LinkRow title="Academy studio" detail="Make paths, add videos, assign people" onPress={() => router.push('/academy/studio')} /> : null}
      </Card>

      {hiring.allowed ? (
        <Card style={{ paddingVertical: Spacing.one, marginTop: Spacing.two }}>
          <LinkRow first title="Hiring" detail="Candidates, L1 calls and each position’s hiring bible" onPress={() => router.push('/more/hiring')} />
          <LinkRow title="Positions" detail="The bibles: questions, ideal answers, red flags, round 2" onPress={() => router.push('/more/hiring/positions')} />
        </Card>
      ) : null}

      <Card style={{ paddingVertical: Spacing.one, marginTop: Spacing.two }}>
        <LinkRow first title={isOwner ? 'Tasks' : 'My tasks'} detail={isOwner ? 'Give your team tasks with due dates and photo proof' : 'What the owner has asked you to do'} onPress={() => router.push('/more/tasks')} />
        {isOwner ? <LinkRow title="Day reports" detail="What each salesperson did today and why follow-ups were missed" onPress={() => router.push('/more/day-reports')} /> : null}
        {role === 'sales' ? <LinkRow title="Day report" detail="Send today's numbers and notes to the owner" onPress={() => router.push('/more/day-report')} /> : null}
      </Card>

      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Business setup</Label>
      <Card style={{ paddingVertical: Spacing.one }}>
        <LinkRow
          first
          title="Products & rates"
          detail={isOwner ? 'Diameters, surfaces and your rate card' : 'Diameters and surfaces'}
          onPress={() => router.push('/more/products')}
        />
        {canSeeParties ? (
          <LinkRow title="Parties" detail="Customers, consultants, suppliers, transporters" onPress={() => router.push('/more/parties')} />
        ) : null}
        {isOwner ? <LinkRow title="Businesses" detail="Each GSTIN’s sales, money to collect, stock and GST" onPress={() => router.push('/more/business')} /> : null}
        <LinkRow title="Company details" detail="Name, GSTIN, address, bank" onPress={() => router.push('/more/company')} />
        {isOwner ? <LinkRow title="Team" detail="Add people and set what they can see" onPress={() => router.push('/more/team')} /> : null}
      </Card>

      <Card style={{ paddingVertical: Spacing.one, marginTop: Spacing.two }}>
        <LinkRow first title="Change password" detail="Pick a new password for your login" onPress={() => router.push('/more/password')} />
      </Card>

      <View style={{ marginTop: Spacing.three }}>
        <Button label="Sign out" variant="secondary" onPress={signOut} />
      </View>
    </Screen>
  );
}
