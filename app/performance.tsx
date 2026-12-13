'use client';
import { useEffect } from 'react';
import { startShow } from './show';

export function Projection() {
  useEffect(() => startShow(), []);
  return null;
}
