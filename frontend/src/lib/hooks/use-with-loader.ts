"use client";

import { useAppDispatch } from "@/lib/store/hooks";
import { startLoading, stopLoading } from "@/lib/store/slices/ui-slice";

export function useWithLoader() {
  const dispatch = useAppDispatch();

  return function withLoader<T extends any[]>(
    fn: (...args: T) => Promise<any> | any
  ) {
    return async (...args: T) => {
      try {
        dispatch(startLoading());
        return await fn(...args);
      } finally {
        dispatch(stopLoading());
      }
    };
  };
}