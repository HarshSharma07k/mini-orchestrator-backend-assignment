import express from "express";
import { z } from "zod";

const CreateWorkflowSchema = z.object({
    workflowId: z.string(),
    steps: z.array(z.object({
        id: z.string(),
        prompt: z.string()
    }))
});

const CreateWorkflowResponse = z.object({
    results: z.array(z.object({
        id: z.string(),
        result: z.string()
    }))
});

const app = express();

app.post("/workflow", (req, res) => {
    const workflow = req.body.workflow;
    const { success, data } = CreateWorkflowSchema.parse(workflow);

    if (!success) {
        return res.status(411).json({
            message: "incorrect inputs"
        });
    }
});

function runAgent(prompt: string): Promise<{ result: string }> {
    return new Promise((resolve) => {

    });
}