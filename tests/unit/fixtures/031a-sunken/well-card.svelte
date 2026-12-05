<script lang="ts">
  // 031a test 12: what the role's words prescribe, which must pass: status
  // text, a badge and a control on a surface-plain card inside a well, and
  // a badge in a Card inside a well.
  import { Badge } from "#lib/registry/ui/badge";
  import * as Card from "#lib/registry/ui/card";
  import { Input } from "#lib/registry/ui/input";
</script>

<section class="surface-sunken grid gap-4 p-4">
  <p class="text-muted-foreground">On the well.</p>
  <div class="surface-plain rounded bg-card p-4">
    <Badge variant="destructive">Failed</Badge>
    <p class="text-destructive">The run failed.</p>
    <Input />
  </div>
  <Card.Root>
    <Card.Content>
      <Badge>New</Badge>
    </Card.Content>
  </Card.Root>
</section>
