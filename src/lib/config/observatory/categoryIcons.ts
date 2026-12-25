import BarChart2 from 'lucide-svelte/icons/bar-chart-2';
import Brain from 'lucide-svelte/icons/brain';
import CalendarDays from 'lucide-svelte/icons/calendar-days';
import CheckSquare from 'lucide-svelte/icons/square-check-big';
import Cloud from 'lucide-svelte/icons/cloud';
import Dices from 'lucide-svelte/icons/dices';
import Download from 'lucide-svelte/icons/download';
import Edit3 from 'lucide-svelte/icons/pen-line';
import FolderTree from 'lucide-svelte/icons/folder-tree';
import GraduationCap from 'lucide-svelte/icons/graduation-cap';
import HeartPulse from 'lucide-svelte/icons/heart-pulse';
import Image from 'lucide-svelte/icons/image';
import Navigation from 'lucide-svelte/icons/navigation';
import Network from 'lucide-svelte/icons/network';
import Palette from 'lucide-svelte/icons/palette';
import Quote from 'lucide-svelte/icons/quote';
import Search from 'lucide-svelte/icons/search';
import Share2 from 'lucide-svelte/icons/share-2';
import Shield from 'lucide-svelte/icons/shield';
import Terminal from 'lucide-svelte/icons/terminal';
import Users from 'lucide-svelte/icons/users';
import type { ComponentType } from 'svelte';

export const categoryIcons: Record<string, ComponentType> = {
	'ai-assistance': Brain,
	'text-editing': Edit3,
	'vault-organization': FolderTree,
	'visualization-mindmaps': Network,
	'media-files': Image,
	'backup-sync': Cloud,
	'import-external-services': Download,
	'ui-appearance': Palette,
	'data-analytics': BarChart2,
	'task-management': CheckSquare,
	'collaboration-teamwork': Users,
	'publishing-export': Share2,
	'workflow-navigation': Navigation,
	'search-discovery': Search,
	'citations-references': Quote,
	'developer-tools': Terminal,
	'security-privacy': Shield,
	'gaming-ttrpg': Dices,
	'study-flashcards': GraduationCap,
	'daily-notes-journaling': CalendarDays,
	'health-money-habits': HeartPulse
};
