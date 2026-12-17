#include <stdio.h>

#define MAX 100

// Function to display current frames
void displayFrames(int frames[], int n)
{
    int i;

    printf("[ ");

    for (i = 0; i < n; i++)
    {
        if (frames[i] == -1)
            printf("- ");
        else
            printf("%d ", frames[i]);
    }

    printf("]");
}

// FIFO Page Replacement Algorithm
void FIFO(int pages[], int n, int capacity)
{
    int frames[MAX];
    int i, j, pointer = 0;
    int faults = 0, hits = 0;
    int found;

    for (i = 0; i < capacity; i++)
        frames[i] = -1;

    printf("\n====================================\n");
    printf("       FIFO PAGE REPLACEMENT\n");
    printf("====================================\n");

    printf("\nPage\tFrames\t\tStatus\n");
    printf("------------------------------------\n");

    for (i = 0; i < n; i++)
    {
        found = 0;

        for (j = 0; j < capacity; j++)
        {
            if (frames[j] == pages[i])
            {
                found = 1;
                break;
            }
        }

        if (found)
        {
            hits++;
            printf("%d\t", pages[i]);
            displayFrames(frames, capacity);
            printf("\tHIT\n");
        }
        else
        {
            frames[pointer] = pages[i];

            pointer = (pointer + 1) % capacity;

            faults++;

            printf("%d\t", pages[i]);
            displayFrames(frames, capacity);
            printf("\tFAULT\n");
        }
    }

    printf("------------------------------------\n");
    printf("Total Page Faults : %d\n", faults);
    printf("Total Page Hits   : %d\n", hits);

    printf("Page Fault Ratio  : %.2f%%\n",
           (float)faults / n * 100);

    printf("Page Hit Ratio    : %.2f%%\n",
           (float)hits / n * 100);
}

// LRU Page Replacement Algorithm
void LRU(int pages[], int n, int capacity)
{
    int frames[MAX];
    int lastUsed[MAX];

    int i, j;
    int faults = 0, hits = 0;
    int found, empty, lru;

    for (i = 0; i < capacity; i++)
    {
        frames[i] = -1;
        lastUsed[i] = -1;
    }

    printf("\n====================================\n");
    printf("        LRU PAGE REPLACEMENT\n");
    printf("====================================\n");

    printf("\nPage\tFrames\t\tStatus\n");
    printf("------------------------------------\n");

    for (i = 0; i < n; i++)
    {
        found = 0;
        empty = -1;

        for (j = 0; j < capacity; j++)
        {
            if (frames[j] == pages[i])
            {
                found = 1;
                lastUsed[j] = i;
                break;
            }

            if (frames[j] == -1)
                empty = j;
        }

        if (found)
        {
            hits++;

            printf("%d\t", pages[i]);
            displayFrames(frames, capacity);
            printf("\tHIT\n");
        }
        else
        {
            faults++;

            if (empty != -1)
            {
                lru = empty;
            }
            else
            {
                lru = 0;

                for (j = 1; j < capacity; j++)
                {
                    if (lastUsed[j] < lastUsed[lru])
                    {
                        lru = j;
                    }
                }
            }

            frames[lru] = pages[i];
            lastUsed[lru] = i;

            printf("%d\t", pages[i]);
            displayFrames(frames, capacity);
            printf("\tFAULT\n");
        }
    }

    printf("------------------------------------\n");
    printf("Total Page Faults : %d\n", faults);
    printf("Total Page Hits   : %d\n", hits);

    printf("Page Fault Ratio  : %.2f%%\n",
           (float)faults / n * 100);

    printf("Page Hit Ratio    : %.2f%%\n",
           (float)hits / n * 100);
}

// Main Function
int main()
{
    int pages[MAX];
    int n, capacity;
    int choice;
    int i;

    printf("\n");
    printf("========================================\n");
    printf("      PAGE REPLACEMENT SIMULATOR\n");
    printf("========================================\n");

    printf("\nEnter number of pages: ");
    scanf("%d", &n);

    if (n < 1 || n > MAX)
    {
        printf("Invalid number of pages!\n");
        return 1;
    }

    printf("Enter number of frames: ");
    scanf("%d", &capacity);

    if (capacity < 1 || capacity > MAX)
    {
        printf("Invalid number of frames!\n");
        return 1;
    }

    printf("\nEnter the page reference string:\n");

    for (i = 0; i < n; i++)
    {
        scanf("%d", &pages[i]);
    }

    do
    {
        printf("\n========================================\n");
        printf("              MAIN MENU\n");
        printf("========================================\n");

        printf("1. FIFO Page Replacement\n");
        printf("2. LRU Page Replacement\n");
        printf("3. Compare Both Algorithms\n");
        printf("4. Exit\n");

        printf("\nEnter your choice: ");
        scanf("%d", &choice);

        switch (choice)
        {
            case 1:
                FIFO(pages, n, capacity);
                break;

            case 2:
                LRU(pages, n, capacity);
                break;

            case 3:
                FIFO(pages, n, capacity);
                LRU(pages, n, capacity);

                printf("\n====================================\n");
                printf("         PERFORMANCE SUMMARY\n");
                printf("====================================\n");

                printf("Both algorithms have been executed.\n");
                printf("Compare their page fault counts above.\n");
                break;

            case 4:
                printf("\nThank you for using the simulator!\n");
                break;

            default:
                printf("\nInvalid choice! Try again.\n");
        }

    } while (choice != 4);

    return 0;
}