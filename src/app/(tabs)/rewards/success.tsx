import { Redirect } from 'expo-router';

export default function RewardsSuccess() {
  return <Redirect href={'/rewards' as never} />;
}
