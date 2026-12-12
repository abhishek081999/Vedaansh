'use client'
import { RouteErrorView, type RouteErrorViewProps } from '@/components/ui/errors/RouteErrorView'

export default function FeatureError(props: Omit<RouteErrorViewProps, 'area' | 'fullHeight'>) {
  return <RouteErrorView {...props} area="profession-lab" />
}
