import { resolveInterestIcon } from "@/utils/interestIcons";

type InterestIconProps = {
  name: string | null;
  title: string;
};

/** Matches the line style of `ContactMethodIcon`. Size is driven by CSS. */
export function InterestIcon({ name, title }: InterestIconProps) {
  const Icon = resolveInterestIcon(name, title);
  return <Icon aria-hidden strokeWidth={1.75} />;
}
