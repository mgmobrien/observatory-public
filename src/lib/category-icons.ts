import BarChart3 from 'lucide-svelte/icons/bar-chart-3';
import CloudUpload from 'lucide-svelte/icons/cloud-upload';
import Code from 'lucide-svelte/icons/code';
import Dices from 'lucide-svelte/icons/dices';
import FolderTree from 'lucide-svelte/icons/folder-tree';
import Image from 'lucide-svelte/icons/image';
import ListChecks from 'lucide-svelte/icons/list-checks';
import Network from 'lucide-svelte/icons/network';
import Palette from 'lucide-svelte/icons/palette';
import Plug from 'lucide-svelte/icons/plug';
import Puzzle from 'lucide-svelte/icons/puzzle';
import Quote from 'lucide-svelte/icons/quote';
import Search from 'lucide-svelte/icons/search';
import Send from 'lucide-svelte/icons/send';
import Shield from 'lucide-svelte/icons/shield';
import Sparkles from 'lucide-svelte/icons/sparkles';
import Type from 'lucide-svelte/icons/type';
import Users from 'lucide-svelte/icons/users';
import Workflow from 'lucide-svelte/icons/workflow';

const ICONS: Record<string, typeof Puzzle> = {
	'ai-assistance': Sparkles,
	'backup-sync': CloudUpload,
	'citations-references': Quote,
	'collaboration-teamwork': Users,
	'data-analytics': BarChart3,
	'developer-tools': Code,
	'gaming-ttrpg': Dices,
	'import-external-services': Plug,
	'media-files': Image,
	'publishing-export': Send,
	'search-discovery': Search,
	'security-privacy': Shield,
	'task-management': ListChecks,
	'text-editing': Type,
	'ui-appearance': Palette,
	'vault-organization': FolderTree,
	'visualization-mindmaps': Network,
	'workflow-navigation': Workflow
};

export const categoryIcon = (id: string) => ICONS[id] ?? Puzzle;
