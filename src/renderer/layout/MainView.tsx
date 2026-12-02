// src/renderer/layout/MainView.tsx

import { createContext, memo, useContext, useState } from "react";

import { Footer } from "@renderer/components/layout/footer/Footer";
import { Navbar } from "@renderer/components/layout/navbar/Navbar";
import { Sidebar } from "@renderer/components/layout/sidebar/Sidebar";
import { APP_REGISTRY, type AppViewId } from "@renderer/registry/appRegistry";
import { useAppStore } from "@renderer/store";

import * as styles from "./mainView.css";

const ViewActivityContext = createContext<boolean>(true);

export const useIsViewActive = (): boolean => useContext(ViewActivityContext);

export const UnknownView = ({ view }: { readonly view: string }) => (
  <div className={styles.unknownViewContainer}>
    <h2>⚠️ SYSTEM ERROR: Unknown View</h2>
    <p>
      レジストリに登録されていない、または指定された画面 ID（{view}
      ）の実体コンポーネントをバインドできませんでした。
    </p>
    <span>src/renderer/registry/appRegistry.ts の定義を確認してください。</span>
  </div>
);

export const MainView = memo(function MainView() {
  const currentView = useAppStore((state) => state.currentView);
  const [visitedViews, setVisitedViews] = useState<AppViewId[]>(() =>
    currentView ? [currentView] : [],
  );

  if (currentView && !visitedViews.includes(currentView)) {
    setVisitedViews((prev) =>
      prev.includes(currentView) ? prev : [...prev, currentView],
    );
  }

  const effectiveVisitedViews =
    currentView && !visitedViews.includes(currentView)
      ? [...visitedViews, currentView]
      : visitedViews;

  const hasRegisteredView = Boolean(APP_REGISTRY[currentView]?.component);

  return (
    <div className={styles.appContainer}>
      <Navbar />

      <div className={styles.contentWrapper}>
        <main className={styles.mainContent}>
          <div className={styles.viewWrapper}>
            {effectiveVisitedViews.map((viewId) => {
              const ViewComponent = APP_REGISTRY[viewId]?.component;
              if (!ViewComponent) return null;

              const isActive = viewId === currentView;

              return (
                <ViewActivityContext.Provider key={viewId} value={isActive}>
                  <div
                    aria-hidden={!isActive}
                    className={styles.viewPane[isActive ? "active" : "hidden"]}
                  >
                    <ViewComponent />
                  </div>
                </ViewActivityContext.Provider>
              );
            })}

            {!hasRegisteredView && <UnknownView view={currentView} />}
          </div>

          <Footer />
        </main>
      </div>

      <Sidebar />
    </div>
  );
});

MainView.displayName = "MainView";