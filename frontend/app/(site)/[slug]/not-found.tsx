import { Button, Container } from "@/components/ui";

export default function StatePageNotFound() {
  return (
    <Container className="py-16 text-center">
      <h1>Page not found</h1>
      <Button href="/" className="mt-6">Back to home</Button>
    </Container>
  );
}
