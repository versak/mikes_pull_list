import type { PageServerLoad } from './$types';
import { todayLocal } from '$lib/dates';
import { getNotes } from '$lib/server/pulllist';

export const load: PageServerLoad = async () => ({
notes: await getNotes(),
today: todayLocal()
});
