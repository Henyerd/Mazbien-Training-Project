import Image from "next/image";
import Link from "next/link";
import Container from "./Container";

export default function AdminHeader() {
  return (
    <header className="py-5">
      <Container className="flex items-center justify-between gap-4">
        <Link
          href="/admin/quotes"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
        >
          <Image src="/blueprint-mark.svg" alt="" width={32} height={40} priority />
          <span className="flex flex-col leading-tight">
            <span className="text-xl font-bold text-navy">Blueprint</span>
            <span className="text-xs font-bold text-stone">Admin</span>
          </span>
        </Link>
      </Container>
    </header>
  );
}
