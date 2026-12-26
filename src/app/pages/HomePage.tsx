// صفحة البداية المؤقتة: الأساس جاهز، والشاشات تُبنى هنا تباعًا
import AppCard from '../../components/ui/AppCard'
import AppEmpty from '../../components/data-display/AppEmpty'

function HomePage() {
  return (
    <AppCard title="TM TECH ERP">
      <AppEmpty description="الأساس والمكونات جاهزة. تُضاف شاشات النظام هنا تباعًا." />
    </AppCard>
  )
}

export default HomePage
