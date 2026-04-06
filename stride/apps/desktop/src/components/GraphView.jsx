import React, { useState, useEffect, useRef } from "react";
import * as d3 from "d3";

const GRAPH_SETTINGS_DEFAULT = {
  showCourses: true,
  showHabits: true,
  showLocked: false,
  showProgress: true,
  nodeSize: 1,
  linkDistance: 100,
  chargeStrength: -300,
  collisionRadius: 30,
  centerForce: 0.05,
};

export function GraphView({ 
  isMobile = typeof window !== "undefined" && window.innerWidth < 900, 
  progress, 
  icons, 
  bg, 
  accent, 
  iconMode, 
  courses, 
  habits, 
  todayHabits, 
  tasks, 
  graphSettings, 
  t, 
  isRTL, 
  coursesLabel, 
  habitsLabel 
}) {
  const svgRef = useRef(null);
  const wrapRef = useRef(null);
  const [nodeScale, setNodeScale] = useState(1);
  const [graphH, setGraphH] = useState(750);
  const [isResizing, setIsResizing] = useState(false);
  
  const prefs = { ...GRAPH_SETTINGS_DEFAULT, ...graphSettings };
  
  const visibleCourses = (courses || []).filter(c => prefs.showCourses && (prefs.showLocked ? true : !c.locked));
  const visibleHabits = (habits || []).filter(() => prefs.showHabits);
  const completedCourses = visibleCourses.filter(c => (progress[c.id] || 0) >= c.sessions.length).length;
  const completedHabits = visibleHabits.filter(h => Boolean(todayHabits?.[h.id])).length;

  return (
    <div ref={wrapRef} style={{ position: "relative", width: "100%", height: graphH }}>
      <svg ref={svgRef} style={{ width: "100%", height: "100%" }} />
    </div>
  );
}
