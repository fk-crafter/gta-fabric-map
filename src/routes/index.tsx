import { createFileRoute } from '@tanstack/react-router'
import { FabricMap } from '../components/FabricMap'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return <FabricMap />
}
