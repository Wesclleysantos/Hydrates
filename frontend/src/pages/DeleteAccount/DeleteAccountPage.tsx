import PageHeading from '../../components/PageHeading'
import DeleteAccountPanel from '../../components/account/DeleteAccountPanel'

export default function DeleteAccountPage() {
  return (
    <div className="settings-page">
      <PageHeading eyebrow="PRIVACIDADE" title="Excluir conta." description="Revise os dados afetados e confirme sua identidade para iniciar a exclusão." />
      <DeleteAccountPanel />
    </div>
  )
}
