import { useCallback, useContext, useLayoutEffect, useReducer, useState } from "react";
import { getCollector } from "./init";
import { isEnabled } from "./init";
import { MemoryMonitorNodeContext } from "./context";

function useNodeInfo() {
  return useContext(MemoryMonitorNodeContext);
}

function reportState(nodeId: string, stateKey: string, value: unknown) {
  if (!isEnabled()) return;
  const collector = getCollector();
  if (!collector) return;
  collector.setState(nodeId, stateKey, value);
}

/**
 * Drop-in replacement for React.useState. Reports state to the collector and registers a setter for the state inspector.
 */
export function useMonitorState<T>(initialState: T | (() => T)): [T, (value: T | ((prev: T) => T)) => void] {
  const nodeInfo = useNodeInfo();
  const [state, setState] = useState(initialState);
  const collector = getCollector();

  const hookIndex = nodeInfo ? nodeInfo.hookIndexRef.current : 0;
  const stateKey = `state_${hookIndex}`;
  if (nodeInfo) nodeInfo.hookIndexRef.current++;

  const nodeId = nodeInfo?.nodeId ?? null;
  const setterKey = nodeId ? `${nodeId}:${stateKey}` : null;
  if (nodeId && collector) reportState(nodeId, stateKey, state);

  useLayoutEffect(() => {
    if (!setterKey || !collector) return;
    collector.setters.set(setterKey, (value: unknown) => setState(value as T));
    return () => {
      collector.setters.delete(setterKey);
    };
  }, [setterKey, collector]);

  const setStateWrapped = useCallback(
    (value: T | ((prev: T) => T)) => {
      setState((prev) => {
        const next = typeof value === "function" ? (value as (prev: T) => T)(prev) : value;
        if (nodeId && collector) reportState(nodeId, stateKey, next);
        return next;
      });
    },
    [nodeId, stateKey, collector]
  );

  return [state, setStateWrapped];
}

/** Action type for state inspector replace. Reducer can handle: (state, { type: '@@memory-monitor/REPLACE', payload }) => payload */
export const REPLACE_STATE_ACTION = "@@memory-monitor/REPLACE" as const;

/**
 * Drop-in replacement for React.useReducer. Reports state to the collector. For state inspector edit, reducer may handle action type @@memory-monitor/REPLACE with payload as new state.
 */
export function useMonitorReducer<S, A>(
  reducer: (state: S, action: A) => S,
  initialState: S,
  initializer?: (arg: S) => S
): [S, (action: A) => void] {
  const nodeInfo = useNodeInfo();
  const [state, dispatch] = useReducer(
    reducer,
    initialState,
    initializer ?? ((s: S) => s)
  ) as [S, (action: A) => void];
  const collector = getCollector();

  const hookIndex = nodeInfo ? nodeInfo.hookIndexRef.current : 0;
  const stateKey = `reducer_${hookIndex}`;
  if (nodeInfo) nodeInfo.hookIndexRef.current++;

  const nodeId = nodeInfo?.nodeId ?? null;
  const setterKey = nodeId ? `${nodeId}:${stateKey}` : null;
  if (nodeId && collector) reportState(nodeId, stateKey, state);

  useLayoutEffect(() => {
    if (!setterKey || !collector) return;
    collector.setters.set(setterKey, (value: unknown) => {
      (dispatch as (action: A) => void)({ type: REPLACE_STATE_ACTION, payload: value } as A);
    });
    return () => {
      collector.setters.delete(setterKey);
    };
  }, [setterKey, collector]);

  const dispatchWrapped = useCallback(
    (action: A) => {
      (dispatch as (action: A) => void)(action);
      if (nodeId && collector) {
        const next = reducer(state, action);
        reportState(nodeId, stateKey, next);
      }
    },
    [nodeId, stateKey, state, reducer, collector]
  );

  return [state, dispatchWrapped];
}
