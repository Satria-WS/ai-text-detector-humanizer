import { saveDetection } from '@/features/history/server/actions/save-detection';
import { saveHumanization } from '@/features/history/server/actions/save-humanization';
import { WorkspaceShell } from './_components/workspace-shell';

export default function HomePage() {
  return (
    <WorkspaceShell
      onSaveDetection={saveDetection}
      onSaveHumanization={saveHumanization}
    />
  );
}
