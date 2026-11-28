// A template re-mounts on every navigation, so each page plays the enter animation.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter flex flex-1 flex-col">{children}</div>;
}
