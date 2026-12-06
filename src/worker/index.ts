import { sieveTask } from "@/features/primes/worker.ts";

import { serve } from "./serve.ts";

serve([sieveTask]);
