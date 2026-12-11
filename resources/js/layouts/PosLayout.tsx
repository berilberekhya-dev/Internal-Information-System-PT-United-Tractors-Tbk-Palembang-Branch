import type {ReactNode} from 'react';

/** The Pos is its own door: no rail, no account menu, nothing that is not needed at the gate (plan 6.2). The page draws its own bar. */
export default function PosLayout({children}: {children: ReactNode}) {
  return <div className="ut-pos">{children}</div>;
}
