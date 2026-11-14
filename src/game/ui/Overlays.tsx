import type { PortfolioData } from '../content';
import { useGame } from '../store';
import { Bookshelf, Desk, RecordCrate, WindowView } from './ApartmentOverlays';
import { Crt, YearDial, YearMemories } from './ArchiveOverlays';
import { Scroll } from './BossHud';
import { KitchenOverlay } from './KitchenOverlay';
import { BrokenRobot, Chat, RobotMonitor } from './LabOverlays';
import { Guestbook, LiftPanel, Mailboxes, Menu, MessageBox, Noticeboard } from './LobbyOverlays';
import { PipePuzzle } from './PipePuzzle';
import { Contact, DishAssembly } from './RoofOverlays';

export function Overlays({ data }: { data: PortfolioData }) {
  const o = useGame((s) => s.ui.overlay);
  if (!o) return null;
  switch (o.kind) {
    case 'lift':
      return <LiftPanel />;
    case 'message':
      return <MessageBox title={o.title} body={o.body} cta={o.cta} />;
    case 'mail':
      return <Mailboxes data={data} />;
    case 'guestbook':
      return <Guestbook />;
    case 'notice':
      return <Noticeboard />;
    case 'menu':
      return <Menu />;
    case 'pipes':
      return <PipePuzzle />;
    case 'kitchen':
      return <KitchenOverlay data={data} />;
    case 'chat':
      return <Chat />;
    case 'robot-monitor':
      return <RobotMonitor />;
    case 'broken-robot':
      return <BrokenRobot />;
    case 'dial':
      return <YearDial />;
    case 'year':
      return <YearMemories year={o.year} />;
    case 'crt':
      return <Crt />;
    case 'scroll':
      return <Scroll />;
    case 'books':
      return <Bookshelf />;
    case 'desk':
      return <Desk />;
    case 'window':
      return <WindowView />;
    case 'record':
      return <RecordCrate />;
    case 'dish':
      return <DishAssembly />;
    case 'contact':
      return <Contact />;
    default:
      return null;
  }
}
