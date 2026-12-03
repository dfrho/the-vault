import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from "@react-email/components";

// One plain template for every notification. React escapes every value, so
// titles, names and review notes can't inject markup.
export type VaultEmailProps = {
  preview: string;
  heading: string;
  lines: string[];
  quote?: string | null;
  cta: { label: string; href: string };
};

const font =
  'Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';

export function VaultEmail({ preview, heading, lines, quote, cta }: VaultEmailProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#fafafa", fontFamily: font, margin: 0, padding: "32px 0" }}>
        <Container
          style={{
            backgroundColor: "#ffffff",
            border: "1px solid #ebebeb",
            borderRadius: 8,
            maxWidth: 520,
            padding: 32,
          }}
        >
          <Text style={{ color: "#666666", fontFamily: "monospace", fontSize: 12, margin: 0 }}>
            The Vault
          </Text>
          <Heading
            as="h1"
            style={{ color: "#171717", fontSize: 20, fontWeight: 600, letterSpacing: "-0.6px", margin: "8px 0 16px" }}
          >
            {heading}
          </Heading>
          {lines.map((line) => (
            <Text key={line} style={{ color: "#4d4d4d", fontSize: 14, lineHeight: "20px", margin: "0 0 12px" }}>
              {line}
            </Text>
          ))}
          {quote ? (
            <Text
              style={{
                borderLeft: "2px solid #ebebeb",
                color: "#171717",
                fontSize: 14,
                lineHeight: "20px",
                margin: "0 0 16px",
                paddingLeft: 12,
                whiteSpace: "pre-wrap",
              }}
            >
              {quote}
            </Text>
          ) : null}
          <Button
            href={cta.href}
            style={{
              backgroundColor: "#171717",
              borderRadius: 6,
              color: "#ffffff",
              fontSize: 14,
              fontWeight: 500,
              padding: "10px 14px",
            }}
          >
            {cta.label}
          </Button>
          <Text style={{ color: "#666666", fontSize: 12, margin: "24px 0 0" }}>
            You get this because you&apos;re a member of The Vault.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
