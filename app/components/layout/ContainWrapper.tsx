import React from "react";

// Page content width and side gutters; reuse it to line something up with the sections.
export const PAGE_CONTAINER = "lg:max-w-[1440px] lg:mx-auto px-6 sm:px-8 lg:px-16";

const ContainWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="bg-white">
      <div className={`${PAGE_CONTAINER} pt-30 lg:pt-40`}>
        {children}
      </div>
    </div>
  );
};

export default ContainWrapper;
