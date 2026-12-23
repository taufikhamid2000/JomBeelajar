import { Redirect } from 'expo-router';

/** Guests get the landing page here (see the root layout); signed-in people go straight to their courses. */
export default function Index() {
  return <Redirect href="/dashboard" />;
}
