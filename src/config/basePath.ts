/** Static, build-time-independent base path of the app. Kept in its own module
 * so components can import it without pulling in `index.tsx` (which has side
 * effects and would otherwise run the boot sequence in tests). */
export const basePath = location.pathname;
