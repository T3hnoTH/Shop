using Microsoft.AspNetCore.Mvc;
using Shop_P41.Services;

namespace Shop_P41.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CategoriesController : Controller
    {
        private readonly ICategoryService _categoryService;
        public CategoriesController(ICategoryService categoryService)
        {
            _categoryService = categoryService;
        }
        [HttpGet]
        public async Task<IActionResult> Read()
        {
            var categories = await _categoryService.GetAllAsync();
            return Ok(categories);
        }
        [HttpPost]
        public async Task<IActionResult> Create(Category category)
        {
            if (ModelState.IsValid == true)
            {
                var result = await _categoryService.CreateAsync(category);
                return Ok(Json(result));
            }
            return BadRequest("Invalid category data");
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] Category category)
        {
            if (ModelState.IsValid)
            {
                _ = await _categoryService.UpdateAsync(id, category);
                return Ok(category);
            }
            return BadRequest("Invalid category data");
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            _ = await _categoryService.DeleteAsync(id);
            return Ok("Category deleted successfully");
        }
    }
}
