import { EnquiryEditScreen } from "./enquiry-edit-screen";

type Props = { params: Promise<{ id: string }> };

export default async function EnquiryEditPage({ params }: Props) {
  const { id } = await params;
  return <EnquiryEditScreen id={id} />;
}