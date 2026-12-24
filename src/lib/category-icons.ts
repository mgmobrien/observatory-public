import {
	BarChart3,
	CloudUpload,
	Code,
	Dices,
	FolderTree,
	Image,
	ListChecks,
	Network,
	Palette,
	Plug,
	Puzzle,
	Quote,
	Search,
	Send,
	Shield,
	Sparkles,
	Type,
	Users,
	Workflow
} from 'lucide-svelte';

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
