declare global {
	namespace App {
		interface PageState {
			/** Why a click on the moon led to this plugin. Gone after a reload or in a shared link. */
			found?: { stars: number; usual: number };
		}
	}
}

export {};
