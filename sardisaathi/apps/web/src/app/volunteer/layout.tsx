import { ReliefNav } from '@/components/shared/ReliefNav';
export default function Layout({ children }: { children: React.ReactNode }) {
  return <ReliefNav volunteer>{children}</ReliefNav>;
}
