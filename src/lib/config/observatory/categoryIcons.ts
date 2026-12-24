import * as Icons from 'lucide-svelte';
import type { ComponentType } from 'svelte';

export const categoryIcons: Record<string, ComponentType> = {
	'ai-assistance': Icons.Brain,
	'text-editing': Icons.Edit3,
	'vault-organization': Icons.FolderTree,
	'visualization-mindmaps': Icons.Network,
	'media-files': Icons.Image,
	'backup-sync': Icons.Cloud,
	'import-external-services': Icons.Download,
	'ui-appearance': Icons.Palette,
	'data-analytics': Icons.BarChart2,
	'task-management': Icons.CheckSquare,
	'collaboration-teamwork': Icons.Users,
	'publishing-export': Icons.Share2,
	'workflow-navigation': Icons.Navigation,
	'search-discovery': Icons.Search,
	'citations-references': Icons.Quote,
	'developer-tools': Icons.Terminal,
	'security-privacy': Icons.Shield,
	'gaming-ttrpg': Icons.Dices,
	'study-flashcards': Icons.GraduationCap,
	'daily-notes-journaling': Icons.CalendarDays,
	'health-money-habits': Icons.HeartPulse
};
