const Footer = () => {
  return (
    <footer className="mt-12 border-t border-slate-200/80 bg-white/60 py-6 text-slate-500">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-center text-xs sm:flex-row sm:px-6 lg:px-8">
        <span>CentSort · a calmer way to keep track of spending</span>
        <span>Built on the{" "}
        <a
          href="https://github.com/pixegami/task-app"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-emerald-700"
        >
          Task App by Pixegami
        </a></span>
      </div>
    </footer>
  );
};

export default Footer;
