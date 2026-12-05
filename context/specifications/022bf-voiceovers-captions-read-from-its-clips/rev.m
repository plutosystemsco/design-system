// Print VNRecognizeTextRequest's supported revisions and its default revision.
#import <Foundation/Foundation.h>
#import <Vision/Vision.h>

int main(void) {
  @autoreleasepool {
    NSIndexSet *s = [VNRecognizeTextRequest supportedRevisions];
    NSMutableArray *a = [NSMutableArray array];
    [s enumerateIndexesUsingBlock:^(NSUInteger i, BOOL *stop) { [a addObject:@(i)]; }];
    printf("supported %s default %lu current %lu\n", [[a componentsJoinedByString:@","] UTF8String],
           (unsigned long)[VNRecognizeTextRequest defaultRevision], (unsigned long)[VNRecognizeTextRequest currentRevision]);
  }
  return 0;
}
